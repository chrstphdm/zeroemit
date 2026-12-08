process TREAT {
    cpu 2
    tag = 'x'
    debug true

    input:
    value(tile)
    path reading

    output:
    path 'out.json'

    script:
    """
    cp ${reading} ${projectDir}/out.json
    """
}

workflow {
    TREAT(channel.of('A01'), channel.of('x'))
}
