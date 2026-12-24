workflow {
    bottles = channel.fromPath('map/bottles.csv')
        .splitCsv(header: true)
        .map { row -> [row.bottle, row.side] }
    lab = channel.fromPath('map/lab.csv')
        .splitCsv(header: true)
        .map { row -> [row.bottle, row.forever.toInteger()] }

    bottles.combine(lab)
        .map { _id, side, _sample, value -> [side, value] }
        .groupTuple()
        .view { side, values -> "${side}: ${values.size()} (${values.min()}..${values.max()})" }
}
