process DRONE {
    maxForks 2
    input:
    path site
    output:
    path 'sample.csv'
    script:
    """
    field drone --in ${site} --out sample.csv
    """
}

process LAB {
    input:
    path sample
    output:
    path 'order.csv'
    script:
    """
    field lab --in ${sample} --out order.csv
    """
}

process MOBILE {
    maxForks 1
    input:
    path order
    output:
    path 'receipt.csv'
    script:
    """
    field mobile --in ${order} --out receipt.csv
    """
}

workflow {
    sites = channel.fromPath('map/tiles/*.json')
    samples = DRONE(sites)
    orders = LAB(samples)
    MOBILE(samples)
        .splitCsv(header: true)
        .view { row -> "${row.tile} ${row.action} ${row.before} -> ${row.after}" }
}
