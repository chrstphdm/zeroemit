workflow CLEAN {
    main:
    tiles = channel.of('A01')

    publish:
    tiles = tiles
}

workflow {
    take:
    input

    main:
    CLEAN()

    emit:
    result = CLEAN.out
}

workflow {
    println('again')
}
